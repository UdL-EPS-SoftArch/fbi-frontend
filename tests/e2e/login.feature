Feature: User login
  Scenario: Successful login
    Given I open the main page
    When I click the button "Login"
    And I enter "demo" and "password"
    Then I should be logged in as "demo"
    And I should be on "/"

  Scenario: A visitor can log in with the email instead of the username
    Given I open the login page
    When I enter "demo@sample.app" and "password"
    Then I should be logged in as "demo"

  Scenario: After logging in I return to the page that asked for the login
    When I visit "/me/history"
    Then I should be on "/login?returnTo=%2Fme%2Fhistory"
    When I enter "demo" and "password"
    Then I should be on "/me/history"

  Scenario: Wrong credentials never say which one is wrong
    Given I open the login page
    When I enter an unknown username and a wrong password
    Then I should see the alert "Incorrect username or password"
    And I should not see "Incorrect email"

  Scenario: A throttled account shows the message of the backend
    Given the backend rejects the login with the code "TOO_MANY_LOGIN_ATTEMPTS"
    When I visit "/login"
    And I enter "demo" and "password"
    Then I should see the alert "Too many failed login attempts, please try again in a few minutes"
    And the "login" button should be disabled

  Scenario: A suspended account is told so
    Given the backend rejects the login with the code "ACCOUNT_SUSPENDED"
    When I visit "/login"
    And I enter "demo" and "password"
    Then I should see the alert "Your account is suspended"

  Scenario: An unverified account can ask for a new verification link
    Given a registered account whose email is not verified
    When I visit "/login"
    And I log in with that account
    Then I should see the alert "Verify your email"
    When I ask for a new verification link
    Then I should see "If that address belongs to an unverified account, we sent it a new link."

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
    When I visit "/register?returnTo=%2Fsubjects"
    And I submit a registration
    Then the registration should keep the return address "/subjects"
