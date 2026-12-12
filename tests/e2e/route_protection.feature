Feature: Route protection
  In order to be guided correctly and keep private data away from unauthorized browsers
  As a platform user
  I want restricted pages to redirect or block me before they load

  Scenario Outline: A visitor is sent to the login page from a protected route
    When I visit "<path>"
    Then I should be on "<login>"
    And I should see the message "You need an account to continue"

    Examples:
      | path                  | login                                   |
      | /tests/1/take         | /login?returnTo=%2Ftests%2F1%2Ftake     |
      | /me/history           | /login?returnTo=%2Fme%2Fhistory         |
      | /me/history?page=2    | /login?returnTo=%2Fme%2Fhistory%3Fpage%3D2 |
      | /my-tests/new         | /login?returnTo=%2Fmy-tests%2Fnew       |
      | /reports/new          | /login?returnTo=%2Freports%2Fnew        |

  Scenario: A visitor returns to the protected page after logging in
    When I visit "/tests/1/take"
    And I enter "demo" and "password"
    Then I should be on "/tests/1/take"

  Scenario Outline: A visitor cannot open the administration area
    When I visit "<path>"
    Then I should see the heading "Not authorized"
    And I should not see "Administration"

    Examples:
      | path                  |
      | /admin                |
      | /admin/subjects       |
      | /admin/official-tests |

  Scenario: A student cannot open the administration area
    Given I open the login page
    When I enter "demo" and "password"
    Then I should see the user page for "demo"
    When I visit "/admin"
    Then I should see the heading "Not authorized"
    And I should not see "Administration"

  Scenario: An administrator can open the administration area
    Given I open the login page
    When I enter "admin" and "password"
    Then I should see the user page for "admin"
    When I visit "/admin"
    Then I should see the heading "Administration"

  Scenario: Rejected stored credentials are treated as a visitor
    Given I have stored the credentials "nobody" and "wrong"
    When I visit "/admin"
    Then I should see the heading "Not authorized"

  Scenario: An external return address is neither followed nor announced
    When I visit "/login?returnTo=https%3A%2F%2Fexample.com"
    Then the login form should be shown without the account message
