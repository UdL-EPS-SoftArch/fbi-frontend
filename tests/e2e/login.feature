Feature: User login
  Scenario: Successful login
    Given I open the main page
    When I click the button "Login"
    And I enter "demo" and "password"
    Then I should see the user page for "demo"

  Scenario Outline: Logging in returns to the page that was asked for
    Given I open the login page with the return address "<returnTo>"
    When I enter "demo" and "password"
    Then I should be on "<destination>"

    Examples:
      | returnTo                  | destination |
      | /subjects                 | /subjects   |
      | https://evil.example/home | /           |
      | //evil.example            | /           |

  Scenario: A page that no longer exists sends the user home with a notice
    Given I open the login page with the return address "/tests/999999"
    When I enter "demo" and "password"
    Then I should be on "/"
    And I should see "The content you were looking for is no longer available"

  Scenario: Registering from a restricted action keeps the return address
    Given the registration is accepted and recorded
    When I visit "/users/register?returnTo=%2Fsubjects"
    And I submit a registration
    Then the registration should keep the return address "/subjects"
